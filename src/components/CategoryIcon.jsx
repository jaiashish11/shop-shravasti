export default function CategoryIcon({ category, className = '', size }) {
  if (!category) return null;

  if (category.image) {
    return (
      <img
        className={`category-icon${className ? ` ${className}` : ''}`}
        src={category.image}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        aria-hidden="true"
      />
    );
  }

  return (
    <span className={className} aria-hidden="true">
      {category.emoji}
    </span>
  );
}
