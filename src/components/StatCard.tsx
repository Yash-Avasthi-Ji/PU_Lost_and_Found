import { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  variant?: 'default' | 'primary' | 'success' | 'warning';
  delay?: number;
}

const variantStyles = {
  default: 'from-background to-muted/30 border-border',
  primary: 'from-blue-500/10 to-indigo-500/5 border-blue-500/20 dark:from-blue-900/20 dark:to-indigo-900/10',
  success: 'from-emerald-500/10 to-teal-500/5 border-emerald-500/20 dark:from-emerald-900/20 dark:to-teal-900/10',
  warning: 'from-amber-500/10 to-orange-500/5 border-amber-500/20 dark:from-amber-900/20 dark:to-orange-900/10',
};

const iconVariantStyles = {
  default: 'bg-muted text-muted-foreground shadow-sm',
  primary: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-blue-500/30 shadow-lg',
  success: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/30 shadow-lg',
  warning: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/30 shadow-lg',
};

export function StatCard({ title, value, icon: Icon, trend, variant = 'default', delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24, delay }}
      whileHover={{ y: -5, scale: 1.02 }}
      className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br p-6 shadow-sm backdrop-blur-md transition-all hover:shadow-xl ${variantStyles[variant]}`}
    >
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/5 blur-2xl pointer-events-none transition-transform group-hover:scale-150 duration-700"></div>
      
      <div className="flex items-center justify-between relative z-10">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-1">{title}</p>
          <p className="mt-1 text-4xl lg:text-5xl font-black tracking-tight text-foreground drop-shadow-sm">{value}</p>
          {trend && <p className="mt-2 text-xs font-medium text-muted-foreground bg-background/50 inline-block px-2 py-1 rounded-md">{trend}</p>}
        </div>
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${iconVariantStyles[variant]}`}>
          <Icon className="h-7 w-7" />
        </div>
      </div>
    </motion.div>
  );
}
