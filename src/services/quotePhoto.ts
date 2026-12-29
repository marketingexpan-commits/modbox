const MAX_DIMENSION = 1000; // Nitidez suficiente para ler medidas escritas à mão no papel
const JPEG_QUALITY = 0.78;
const MAX_FILE_SIZE_MB = 15;

/**
 * Comprime uma foto de desenho no papel / croqui / local do orçamento
 * mantendo a proporção original para não cortar nenhuma medida.
 * Resultado típico: ~60-110 KB em data URL JPEG.
 */
export async function processQuotePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      reject(new Error(`Arquivo muito grande (máximo ${MAX_FILE_SIZE_MB}MB). Selecione uma foto menor.`));
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Falha ao processar a imagem.'));
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Falha ao carregar a imagem. Verifique o formato do arquivo.'));
    };

    img.src = objectUrl;
  });
}
