import { Box, Heading } from '@radix-ui/themes';
import type { ReactNode } from 'react';

type SectionCardProps = {
  title: string;
  children: ReactNode;
};

const SectionCard = ({ title, children }: SectionCardProps) => {
  return (
    <Box style={{ border: '1px solid var(--gray-6)', borderLeft: '3px solid var(--blue-7)', borderRadius: 'var(--radius-2)', backgroundColor: 'var(--gray-2)' }}>
      <Box style={{ padding: '8px 10px', borderBottom: '1px solid var(--blue-6)' }}>
        <Heading size="2" style={{ textAlign: 'left', color: 'var(--blue-11)' }}>{title}</Heading>
      </Box>
      <Box style={{ padding: 8 }}>
        {children}
      </Box>
    </Box>
  );
};

export default SectionCard;


