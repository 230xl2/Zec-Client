import qrcode from "qrcode-generator";

/**
 * The squares of a QR code for `text`, row by row; true is a dark square.
 * Text is encoded byte for byte, so pass ASCII (payment links already are).
 */
export function qrMatrix(text: string): boolean[][] {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, column) => code.isDark(row, column)),
  );
}

/** One SVG path that draws every dark square, each one unit wide. */
export function qrPath(matrix: boolean[][]): string {
  return matrix
    .flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : [])))
    .join("");
}
