import cookieParser from 'cookie-parser';
export function decodeCookieValue(value) {
    try {
        return decodeURIComponent(value);
    }
    catch {
        return value;
    }
}
export const adminCookieParser = cookieParser(undefined, {
    decode: decodeCookieValue,
});
