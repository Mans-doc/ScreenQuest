export function bearerToken(authorization:string|null):string|null {
  const match=authorization?.match(/^Bearer ([0-9a-f]{64})$/i);
  return match?match[1]:null;
}
