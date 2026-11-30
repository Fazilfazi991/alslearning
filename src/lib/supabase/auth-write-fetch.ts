/** Refuse redirects of the setup password write; other Auth requests are unchanged. */
export function authWriteWithoutRedirect(baseUrl: string, upstream: typeof fetch = fetch): typeof fetch {
  const endpoint = new URL(`${baseUrl.replace(/\/+$/, "")}/auth/v1/user`);
  return (input, init) => {
    const address = input instanceof Request ? input.url : input.toString();
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    let isAuthUserWrite = false;
    try {
      const url = new URL(address);
      isAuthUserWrite = method === "PUT" && url.origin === endpoint.origin && url.pathname === endpoint.pathname;
    } catch { /* Fetch retains its normal handling of malformed requests. */ }
    return upstream(input, isAuthUserWrite ? { ...init, redirect: "error" } : init);
  };
}
