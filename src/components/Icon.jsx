import * as Icons from 'lucide-react';

const toPascal = (name = '') =>
  name
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const Icon = ({ name, size = 18, className }) => {
  const IconComponent = Icons[toPascal(name)] || Icons.Circle;
  return <IconComponent size={size} className={className} />;
};

export default Icon;
