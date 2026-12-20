
import { ProtocolSchema } from "./protocol.schema";

export function validateProtocol(data: unknown) {
  const result = ProtocolSchema.safeParse(data);

  if (!result.success) {
    return {
      valid: false,
      errors: result.error.issues
    };
  }

  return {
    valid: true,
    errors: []
  };
}
