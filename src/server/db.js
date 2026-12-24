import "./env.mjs";
import { createRequire } from "node:module";
import mongoose from "mongoose";

const dns = createRequire(import.meta.url)("dns");

let connectionPromise;

async function resolveSrvUri(uri) {
  const parsed = new URL(uri);
  if (parsed.protocol !== "mongodb+srv:") return uri;

  const resolver = new dns.promises.Resolver();
  resolver.setServers(["8.8.8.8", "8.8.4.4"]);

  const serviceName = parsed.searchParams.get("srvServiceName") || "mongodb";
  const [records, textRecords] = await Promise.all([
    resolver.resolveSrv(`_${serviceName}._tcp.${parsed.hostname}`),
    resolver.resolveTxt(parsed.hostname).catch((error) => {
      if (error.code === "ENODATA" || error.code === "ENOTFOUND") return [];
      throw error;
    }),
  ]);

  if (records.length === 0) {
    throw new Error("MongoDB SRV lookup returned no hosts.");
  }
  if (textRecords.length > 1) {
    throw new Error("MongoDB TXT lookup returned multiple records.");
  }

  const srvDomain = parsed.hostname.split(".").slice(1).join(".").toLowerCase();
  const hosts = records.map(({ name, port }) => {
    const hostname = name.replace(/\.$/, "");
    const hostnameDomain = hostname.split(".").slice(1).join(".").toLowerCase();
    if (
      !srvDomain ||
      (hostnameDomain !== srvDomain &&
        !hostnameDomain.endsWith(`.${srvDomain}`))
    ) {
      throw new Error("MongoDB SRV record hostname does not match the cluster domain.");
    }
    return `${hostname}:${port || 27017}`;
  });

  const options = new URLSearchParams(parsed.searchParams);
  if (textRecords.length === 1) {
    const textOptions = new URLSearchParams(textRecords[0].join(""));
    const allowedTextOptions = new Set(["authSource", "replicaSet", "loadBalanced"]);
    for (const [key, value] of textOptions) {
      if (!allowedTextOptions.has(key) || !value) {
        throw new Error("MongoDB TXT record contains an unsupported option.");
      }
      if (!options.has(key)) options.set(key, value);
    }
  }

  if (!options.has("tls") && !options.has("ssl")) {
    options.set("tls", "true");
  }

  const authorityStart = uri.indexOf("://") + 3;
  const suffixOffset = uri.slice(authorityStart).search(/[/?#]/);
  const authorityEnd =
    suffixOffset === -1 ? uri.length : authorityStart + suffixOffset;
  const authority = uri.slice(authorityStart, authorityEnd);
  const userInfo = authority.includes("@")
    ? authority.slice(0, authority.lastIndexOf("@") + 1)
    : "";
  const query = options.toString();
  const suffix = `${parsed.pathname}${query ? `?${query}` : ""}${parsed.hash}`;

  return `mongodb://${userInfo}${hosts.join(",")}${suffix}`;
}

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose;

  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGO_URI or MONGODB_URI must be configured.");
  }

  if (!connectionPromise) {
    connectionPromise = resolveSrvUri(uri)
      .then((connectionUri) =>
        mongoose.connect(connectionUri, { serverSelectionTimeoutMS: 10000 }),
      )
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }

  await connectionPromise;
  return mongoose;
}

export { connectDatabase };
