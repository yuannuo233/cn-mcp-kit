#!/usr/bin/env node
// index.js — MCP server entry: registers all tools, then listens on stdio
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { register as registerAmount } from './tools/amount.js';
import { register as registerCnNum } from './tools/cnnum.js';
import { register as registerNumberCn } from './tools/numbercn.js';
import { register as registerIdcard } from './tools/idcard.js';
import { register as registerPinyin } from './tools/pinyin.js';
import { register as registerLunar } from './tools/lunar.js';
import { register as registerS2T } from './tools/s2t.js';
import { register as registerTextStats } from './tools/textstats.js';
import { register as registerFullwidth } from './tools/fullwidth.js';
import { register as registerTime } from './tools/time.js';

// Each tools/*.js file exports one register(server). Add a tool = add two lines here.
const server = new McpServer({
  name: 'cn-mcp-kit',
  version: '1.1.0'
});

registerAmount(server);
registerCnNum(server);
registerNumberCn(server);
registerIdcard(server);
registerPinyin(server);
registerLunar(server);
registerS2T(server);
registerTextStats(server);
registerFullwidth(server);
registerTime(server);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('cn-mcp-kit started');
