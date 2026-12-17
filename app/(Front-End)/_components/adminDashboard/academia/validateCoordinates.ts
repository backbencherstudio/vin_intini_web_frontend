type CoordinateInput = string | number | null | undefined;

export interface CoordinateErrors {
  latitude?: string;
  longitude?: string;
}

export interface CoordinateResult {
  errors: CoordinateErrors;
  /** True when there is nothing to fix. */
  isValid: boolean;
  latitude: number | null;
  longitude: number | null;
}

// A plain decimal such as 38.9383 or -92.3286. Number() would also accept
// "1e5", "0x10" or "Infinity", and "38.93," would silently become NaN → 0.
const PLAIN_DECIMAL = /^[-+]?\d+(\.\d+)?$/;

function checkOne(
  value: string,
  name: "Latitude" | "Longitude",
  limit: number,
): { error?: string; number: number | null } {
  if (!PLAIN_DECIMAL.test(value)) {
    return {
      error: `${name} must be a plain number, e.g. ${name === "Latitude" ? "38.9383" : "-92.3286"} (no commas, spaces or letters).`,
      number: null,
    };
  }
  const number = Number(value);
  if (number < -limit || number > limit) {
    return {
      error: `${name} must be between -${limit} and ${limit}.`,
      number: null,
    };
  }
  return { number };
}

/**
 * Checks the map coordinates of an academia form.
 * required: both values must be filled; otherwise both may be left empty.
 */
export function validateCoordinates(
  latitudeInput: CoordinateInput,
  longitudeInput: CoordinateInput,
  { required }: { required: boolean },
): CoordinateResult {
  const lat = String(latitudeInput ?? "").trim();
  const lng = String(longitudeInput ?? "").trim();
  const errors: CoordinateErrors = {};
  let latitude: number | null = null;
  let longitude: number | null = null;

  if (!lat && !lng && !required) {
    return { errors, isValid: true, latitude, longitude };
  }

  if (!lat) {
    errors.latitude = required
      ? "Latitude is required."
      : "Enter the latitude too, or leave both empty.";
  } else {
    const result = checkOne(lat, "Latitude", 90);
    errors.latitude = result.error;
    latitude = result.number;
  }

  if (!lng) {
    errors.longitude = required
      ? "Longitude is required."
      : "Enter the longitude too, or leave both empty.";
  } else {
    const result = checkOne(lng, "Longitude", 180);
    errors.longitude = result.error;
    longitude = result.number;
  }

  if (!errors.latitude) delete errors.latitude;
  if (!errors.longitude) delete errors.longitude;

  return {
    errors,
    isValid: !errors.latitude && !errors.longitude,
    latitude,
    longitude,
  };
}
