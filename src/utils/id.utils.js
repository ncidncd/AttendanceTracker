export function generateId() {
  const now = Date.now();
  const rand = Math.floor(Math.random() * 1e9);
  return `${now}-${rand}`;
}

