import type { PhotoDraft, PhotoSlotKey } from './types';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const MAX_INPUT_BYTES = 12 * 1024 * 1024; // 12 MB antes da compressão
const MAX_DIMENSION = 1280;

export async function validateAndCompressPhoto(
  file: File,
  slot: PhotoSlotKey,
  label: string,
): Promise<PhotoDraft> {
  if (!ALLOWED_TYPES.includes(file.type) && !file.type.startsWith('image/')) {
    throw new Error('Formato inválido. Envie uma foto em JPG, PNG ou WebP.');
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('A foto é muito grande (máximo 12 MB). Escolha outra imagem.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Não foi possível ler a foto selecionada.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error('Não foi possível abrir a imagem. Tente JPG ou PNG.'));
    image.src = dataUrl;
  });

  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Seu navegador não permitiu otimizar a imagem.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.8);
  const base64Length = compressedUrl.split(',')[1]?.length ?? 0;
  const estimatedBytes = Math.round((base64Length * 3) / 4);

  return {
    slot,
    label,
    fileName: file.name || `${slot}.jpg`,
    mimeType: 'image/jpeg',
    sizeBytes: estimatedBytes,
    width,
    height,
    dataUrl: compressedUrl,
  };
}

export function formatKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
