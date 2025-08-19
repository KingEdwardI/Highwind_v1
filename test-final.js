// Final test of @@CALL syntax
import { detectToolCalls } from './src/lib/toolCall.ts';

const testCases = [
  // Basic cases
  ['@@CALL|get_time|', 'no args'],
  ['@@CALL|get_time|{"locale":"en-US"}', 'JSON args'],
  ['@@CALL|echo|hello world', 'string args'],
  ['@@CALL|add|1|2|3', 'multiple args'],
  
  // Real-world text
  ['The current time is:\n@@CALL|get_time|\nHope that helps!', 'with newlines'],
  ['Let me check: @@CALL|get_time|{"locale":"fr-FR"}', 'inline'],
  
  // Edge cases that should work
  ['@@ CALL | get_time |', 'with spaces'],
  ['@@CALL|get_time', 'no trailing pipe'],
];

console.log('Final @@CALL syntax tests:\n');

testCases.forEach(([text, desc]) => {
  const calls = detectToolCalls(text);
  console.log(`${desc}: "${text}"`);
  if (calls.length > 0) {
    console.log(`✓ Found: ${calls[0].name}, args:`, calls[0].args);
  } else {
    console.log('✗ No calls found');
  }
  console.log();
});
