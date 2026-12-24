export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.expose = true;
    this.errors = errors;
  }
}

export const notFound = (what) => new HttpError(404, `${what} not found`);
export const forbidden = (message) => new HttpError(403, message);
export const badRequest = (message, errors) =>
  new HttpError(400, message, errors);
