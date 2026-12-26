/** A response the API refused. The message can be shown to the user. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface Result<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** The data of a successful call, or an ApiError: `unwrap(await api.GET(...))`. */
export function unwrap<T>({ data, error, response }: Result<T>): T {
  if (!response.ok) throw new ApiError(response.status, readMessage(error));

  // Only a 204 has no data, and its T says so.
  return data as T;
}

// Nest sends `message` as a string, or as a list from input validation.
function readMessage(body: unknown): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }

  return 'Something went wrong';
}
