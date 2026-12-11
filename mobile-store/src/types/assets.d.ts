declare module '*.jpeg';
declare module '*.jpg';
declare module '*.png';
declare module 'qrcode/lib/core/qrcode' {
  export interface QRModules {
    size: number;
    get(row: number, col: number): number;
  }
  export function create(
    text: string,
    options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' }
  ): { modules: QRModules };
}
