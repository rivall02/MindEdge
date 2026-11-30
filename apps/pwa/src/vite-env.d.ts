/// <reference types="vite/client" />

interface BarcodeDetectorResult { rawValue: string }
declare class BarcodeDetector {
  constructor(options?: { formats?: string[] })
  detect(source: ImageBitmapSource): Promise<BarcodeDetectorResult[]>
}
