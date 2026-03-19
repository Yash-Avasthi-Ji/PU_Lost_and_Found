import { useSignedUrl } from '@/hooks/useSignedUrl';

interface SignedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  storagePath: string | null | undefined;
}

export function SignedImage({ storagePath, alt, ...props }: SignedImageProps) {
  const url = useSignedUrl(storagePath);
  if (!url) return null;
  return <img src={url} alt={alt || ''} {...props} />;
}
