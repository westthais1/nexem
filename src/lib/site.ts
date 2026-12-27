/** Endereço público do Nexem, usado em links canônicos e compartilhamentos. */
export const SITE_URL = "https://nexem.com.br";
export const APP_VERSION = "1.1";

/** Metadados de página pública: título, descrição, prévia de link e endereço canônico. */
export const canonical = (path: string) => [{ rel: "canonical", href: `${SITE_URL}${path}` }];
