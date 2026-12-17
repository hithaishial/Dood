export default function DoodLogo({ className = 'w-9 h-9' }) {
  return (
    <img
      src="/images/dood-logo.png"
      alt="Dood"
      className={`${className} rounded-full object-contain shrink-0`}
    />
  );
}
