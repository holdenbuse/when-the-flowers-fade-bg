export async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text.trim()) throw new Error("The castle did not answer. Try again.");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("The castle did not answer. Try again.");
  }
}
