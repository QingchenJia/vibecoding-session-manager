import assert from 'node:assert/strict';
import test from 'node:test';
import { handleComplete } from '../src/completion.js';

test('completes current agent names including antigravity and drops cc shorthand', async () => {
  assert.deepEqual(await handleComplete('vibe list -a cla', 16), ['claude']);
  assert.deepEqual(await handleComplete('vibe list -a anti', 17), ['antigravity']);
  assert.deepEqual(await handleComplete('vibe list -a gem', 16), ['gemini']);
  assert.deepEqual(await handleComplete('vibe list -a open', 17), ['opencode']);
  const cResults = await handleComplete('vibe list -a c', 14);
  assert.deepEqual(cResults, ['claude', 'copilot', 'codex']);
  assert.equal(cResults.includes('cc'), false);
});

test('completes --orphan flag on list and prune commands', async () => {
  assert.deepEqual(await handleComplete('vibe list --or', 14), ['--orphan']);
  assert.deepEqual(await handleComplete('vibe prune --or', 15), ['--orphan']);
});
