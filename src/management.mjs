export const managementOrigin = import.meta.env?.VITE_FUSIONAL_MANAGE_ORIGIN ?? "http://127.0.0.1:8099";

function checkedOrigin(value) {
  const url = new URL(value);
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(loopback && url.protocol === "http:")) ||
      url.href !== url.origin + "/") {
    throw new Error("Invalid management API origin");
  }
  return url.origin;
}

export function managementClient(configuredOrigin, fetchImpl = fetch) {
  return async function send(api, token, key, action) {
    if (!token || token.trim().length < 32) throw new Error("A management token is required");
    if (!["start", "stop"].includes(action) || !/^[a-z0-9-]+$/.test(key)) {
      throw new Error("Invalid management action");
    }
    const origin = checkedOrigin(configuredOrigin);
    if (checkedOrigin(api) !== origin) throw new Error("Unapproved management destination");
    const response = await fetchImpl(origin + "/" + action + "/" + key, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      redirect: "error",
      credentials: "omit",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Management HTTP ${response.status}`);
    return response.json();
  };
}

export const sendManagementCommand = managementClient(managementOrigin);
