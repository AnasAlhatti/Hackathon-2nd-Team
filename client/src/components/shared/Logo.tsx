import { Link } from 'react-router'
import logo from '../../assets/brand/livo-logo.png'
import logoLight from '../../assets/brand/livo-logo-light.png'
import mark from '../../assets/brand/livo-mark.png'
import { cn } from '../../lib/cn.ts'

/** The official LIVO logo (raster from the brand files). */
export function Logo({ light, className, to = '/' }: { light?: boolean; className?: string; to?: string | null }) {
  const img = <img src={light ? logoLight : logo} alt="LIVO" width={720} height={288} className={cn('h-9 w-auto', className)} />
  if (to === null) return img
  return (
    <Link to={to} className="inline-flex shrink-0 items-center rounded-lg" aria-label="LIVO home">
      {img}
    </Link>
  )
}

export function LogoMark({ className }: { className?: string }) {
  return <img src={mark} alt="" width={256} height={206} className={cn('h-7 w-auto', className)} />
}
