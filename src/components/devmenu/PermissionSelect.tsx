import { Button, DropdownMenu, Flex, Text } from '@radix-ui/themes';
import { ChevronDown } from 'lucide-react';
import type { Permission } from '../../store/devSlice';

const getPermissionColor = (permission: Permission) => {
  switch (permission) {
    case 'allow': return 'green';
    case 'ask': return 'orange';
    case 'deny': return 'red';
    default: return 'gray';
  }
};

const PermissionSelect = ({ permission, onChange }: { permission: Permission; onChange: (p: Permission) => void }) => (
  <DropdownMenu.Root>
    <DropdownMenu.Trigger>
      <Button variant="soft" size="1" style={{ minWidth: 96 }}>
        <Flex align="center" justify="between" style={{ width: '100%' }}>
          <Text size="1" color={getPermissionColor(permission)}>{permission}</Text>
          <ChevronDown size={12} />
        </Flex>
      </Button>
    </DropdownMenu.Trigger>
    <DropdownMenu.Content>
      <DropdownMenu.RadioGroup value={permission} onValueChange={(value) => onChange(value as Permission)}>
        <DropdownMenu.RadioItem value="allow"><Text size="2">Allow</Text></DropdownMenu.RadioItem>
        <DropdownMenu.RadioItem value="ask"><Text size="2">Ask</Text></DropdownMenu.RadioItem>
        <DropdownMenu.RadioItem value="deny"><Text size="2">Deny</Text></DropdownMenu.RadioItem>
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Content>
  </DropdownMenu.Root>
);

export default PermissionSelect;


