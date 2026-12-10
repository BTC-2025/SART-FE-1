export type IndiaDocumentType =
  | 'mobile'
  | 'otp'
  | 'vehicleReg'
  | 'rcNumber'
  | 'drivingLicence'
  | 'pan'
  | 'aadhaar'
  | 'chassisVin'
  | 'engineNumber';

export interface IndiaDocumentRule {
  label: string;
  lengthRule: string;
  example: string;
  regex: RegExp;
  errorMessage: string;
}

export const INDIA_DOCUMENT_RULES: Record<IndiaDocumentType, IndiaDocumentRule> = {
  mobile: {
    label: 'Mobile Number',
    lengthRule: 'Exactly 10 digits',
    example: '9876543210',
    regex: /^[6-9]\d{9}$/,
    errorMessage: 'Enter a valid 10-digit Indian mobile number (e.g., 9876543210).'
  },
  otp: {
    label: 'OTP',
    lengthRule: 'Exactly 6 digits',
    example: '123456',
    regex: /^\d{6}$/,
    errorMessage: 'Enter a valid 6-digit OTP (e.g., 123456).'
  },
  vehicleReg: {
    label: 'Vehicle Registration Number',
    lengthRule: 'Format varies',
    example: 'AP39AB1234',
    regex: /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/,
    errorMessage: 'Enter a valid vehicle registration number (e.g., AP39AB1234).'
  },
  rcNumber: {
    label: 'RC Number',
    lengthRule: 'As printed on RC',
    example: 'AP39AB1234',
    regex: /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/,
    errorMessage: 'Enter a valid RC number as printed on RC (e.g., AP39AB1234).'
  },
  drivingLicence: {
    label: 'Driving Licence (DL)',
    lengthRule: 'Variable',
    example: 'AP0120200012345',
    regex: /^[A-Z]{2}\d{2}[A-Z0-9]{8,15}$/,
    errorMessage: 'Enter a valid Driving Licence number (e.g., AP0120200012345).'
  },
  pan: {
    label: 'PAN Card',
    lengthRule: 'Exactly 10 characters',
    example: 'ABCDE1234F',
    regex: /^[A-Z]{5}\d{4}[A-Z]$/,
    errorMessage: 'Enter a valid 10-character PAN number (e.g., ABCDE1234F).'
  },
  aadhaar: {
    label: 'Aadhaar Number',
    lengthRule: 'Exactly 12 digits',
    example: '123456789012',
    regex: /^\d{12}$/,
    errorMessage: 'Enter a valid 12-digit Aadhaar number (e.g., 123456789012).'
  },
  chassisVin: {
    label: 'Chassis Number (VIN)',
    lengthRule: '17 characters for standard modern vehicles',
    example: 'MA3XXXXXXXXXXXXXX',
    regex: /^[A-HJ-NPR-Z0-9]{17}$/,
    errorMessage: 'Enter a valid 17-character Chassis/VIN number (excluding I, O, Q).'
  },
  engineNumber: {
    label: 'Engine Number',
    lengthRule: 'Variable',
    example: 'Manufacturer-specific',
    regex: /^[A-Z0-9]{6,20}$/,
    errorMessage: 'Enter a valid alphanumeric Engine Number (6–20 characters).'
  }
};

export function validateIndiaDocument(
  type: IndiaDocumentType,
  rawValue: string
): { valid: boolean; normalized: string; message?: string } {
  const rule = INDIA_DOCUMENT_RULES[type];
  const normalized =
    type === 'mobile' || type === 'otp' || type === 'aadhaar'
      ? rawValue.replace(/\D/g, '')
      : rawValue.replace(/[\s-]/g, '').toUpperCase();

  if (!rule.regex.test(normalized)) {
    return { valid: false, normalized, message: rule.errorMessage };
  }
  return { valid: true, normalized };
}
