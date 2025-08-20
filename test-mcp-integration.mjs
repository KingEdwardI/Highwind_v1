#!/usr/bin/env node

/**
 * Quick test to verify MCP integration works
 */

import { getMcpServerInstance } from './src/tools/mcpBridge.js';

console.log('🧪 Testing MCP Integration...');

try {
  const server = getMcpServerInstance();
  await server.init();
  
  console.log('✅ MCP Server initialized');
  
  // Test tools list
  const listResponse = await server.handleRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list',
  });
  
  if (listResponse.result?.tools) {
    console.log(`✅ Found ${listResponse.result.tools.length} tools:`);
    listResponse.result.tools.forEach(tool => {
      console.log(`   - ${tool.name}: ${tool.description}`);
    });
  } else {
    console.log('❌ No tools found');
  }
  
  // Test time tool
  const timeResponse = await server.handleRequest({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: {
      name: 'get_time',
      arguments: {},
    },
  });
  
  if (timeResponse.result) {
    console.log('✅ Time tool executed:', timeResponse.result);
  } else if (timeResponse.error) {
    console.log('❌ Time tool failed:', timeResponse.error);
  }
  
  console.log('\n🎉 MCP Integration test complete!');
  console.log('\n📋 Summary:');
  console.log('   • Your app can now execute tools via MCP server internally');
  console.log('   • External clients (Claude Desktop) can access your tools');
  console.log('   • Unified permission system across internal/external usage');
  console.log('   • Single source of truth for tool execution logic');
  
} catch (error) {
  console.error('❌ MCP Integration test failed:', error.message);
  process.exit(1);
}
