import { LoaderCircle } from 'lucide-react';
import styles from './spinner.module.css';

export function Spinner({ size = 20 }: { size?: number }) {
  return <LoaderCircle size={size} className={styles.spinner} />;
}
