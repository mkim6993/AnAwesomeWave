// Test file that should PASS linting (no errors)

export function goodFunction(name: string) {
  const message = `Hello, ${name}!`; // ✅ No issues

  return message;
}
