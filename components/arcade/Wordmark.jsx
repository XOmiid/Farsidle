import Image from 'next/image';

export default function Wordmark({ className }) {
  return (
    <Image
      className={className}
      src="/brand/farsidle.svg"
      alt="فارسیدل"
      width={365}
      height={122}
      unoptimized
    />
  );
}
