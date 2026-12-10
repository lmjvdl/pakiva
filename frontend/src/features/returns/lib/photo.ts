/** Same-origin download route for a return photo (cookie-authenticated BFF); the API gives `/api/returns/photos/<id>/`. */
export const photoHref = (apiUrl: string): string => `/bff${apiUrl.replace(/^\/api/, "")}`;
