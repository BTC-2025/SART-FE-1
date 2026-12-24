"use client";

import { FormEvent, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { Navbar, SubNavbar } from "@/components/nav";

const SECTIONS = [
  "Orders",
  "Categories",
  "Sub Categories",
  "Sub Sub Categories",
  "Products",
  "Brands",
  "Banners",
] as const;

type Section = (typeof SECTIONS)[number];

type Category = {
  id: number;
  name: string;
  description: string;
};

export default function BuyVehicalsPage() {
  const [activeSection, setActiveSection] = useState<Section>("Categories");
  const [categories, setCategories] = useState<Category[]>([]);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [search, setSearch] = useState("");

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name) return;

    setCategories((current) => [
      ...current,
      {
        id: Date.now(),
        name,
        description: categoryDescription.trim(),
      },
    ]);
    setCategoryName("");
    setCategoryDescription("");
    setIsAddingCategory(false);
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Navbar />
      <SubNavbar />
      <main className="mx-auto max-w-[1440px] px-4 py-8">
        <div className="mb-6">
          <p className="text-sm font-medium text-[#1e135e]">Buy Vehicles</p>
         
        </div>

        <nav
          aria-label="Vehicle marketplace sections"
          className="mb-6 flex gap-2 overflow-x-auto border-b border-gray-200"
        >
          {SECTIONS.map((section) => (
            <button
              key={section}
              type="button"
              onClick={() => setActiveSection(section)}
              aria-current={activeSection === section ? "page" : undefined}
              className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeSection === section
                  ? "border-[#1e135e] text-[#1e135e]"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {section}
            </button>
          ))}
        </nav>

        {activeSection === "Categories" ? (
          <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Categories</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Organize the vehicles listed in your marketplace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingCategory(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1e135e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#302477]"
              >
                <Plus size={16} />
                Add Category
              </button>
            </div>

            <div className="border-b border-gray-100 p-5">
              <label className="relative block max-w-sm">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search categories"
                  aria-label="Search categories"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#1e135e] focus:ring-2 focus:ring-[#1e135e]/10"
                />
              </label>
            </div>

            {isAddingCategory && (
              <form
                onSubmit={handleCreateCategory}
                className="m-5 rounded-xl border border-[#d9d4f0] bg-[#faf9ff] p-5"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">Create category</h3>
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    aria-label="Close category form"
                    className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium text-gray-700">
                    Category name
                    <input
                      autoFocus
                      required
                      value={categoryName}
                      onChange={(event) => setCategoryName(event.target.value)}
                      placeholder="e.g. Cars"
                      className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-[#1e135e] focus:ring-2 focus:ring-[#1e135e]/10"
                    />
                  </label>
                  <label className="text-sm font-medium text-gray-700">
                    Description <span className="font-normal text-gray-400">(optional)</span>
                    <input
                      value={categoryDescription}
                      onChange={(event) => setCategoryDescription(event.target.value)}
                      placeholder="Add a short description"
                      className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 font-normal outline-none transition focus:border-[#1e135e] focus:ring-2 focus:ring-[#1e135e]/10"
                    />
                  </label>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#1e135e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#302477]"
                  >
                    Save Category
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Category name</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredCategories.map((category) => (
                    <tr key={category.id} className="text-gray-700">
                      <td className="px-5 py-4 font-medium text-gray-900">
                        {category.name}
                      </td>
                      <td className="px-5 py-4">
                        {category.description || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredCategories.length === 0 && (
                <div className="px-5 py-12 text-center">
                  <p className="font-medium text-gray-800">
                    {search ? "No matching categories" : "No categories yet"}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {search
                      ? "Try another search term."
                      : "Add a category to start organizing vehicles."}
                  </p>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{activeSection}</h2>
            <p className="mt-2 text-sm text-gray-500">
              This section is ready to be set up.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
