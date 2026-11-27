import { base } from "../__core/app";
import { cachedInflation } from "../services/inflation";
export const inflation = { get: base.handler(() => cachedInflation()) };
