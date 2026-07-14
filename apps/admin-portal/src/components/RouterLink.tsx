import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

export const RouterLink = forwardRef<
  HTMLAnchorElement,
  React.AnchorHTMLAttributes<HTMLAnchorElement>
>(({ href, ...rest }, ref) => {
  return <Link ref={ref} to={href ?? '#'} {...rest} />;
});

RouterLink.displayName = 'RouterLink';
