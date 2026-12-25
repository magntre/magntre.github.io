import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sidebarByProduct } from '../src/sidebar.ts';

const source = (product, label, mount) => ({ repo: 'magntre/core', folder: 'docs', mount, product, label });
const group = (label, directory) => ({ label, items: [{ autogenerate: { directory } }] });

test('each product is one group holding its sources, in the order of the list', () => {
  const sidebar = sidebarByProduct([
    source('Accounting', 'Guide', 'accounting/guide'),
    source('Core', 'Operations', 'core/operations'),
    source('Accounting', 'Operations', 'accounting/operations'),
  ]);
  assert.deepEqual(sidebar, [
    { label: 'Accounting', items: [group('Guide', 'accounting/guide'), group('Operations', 'accounting/operations')] },
    { label: 'Core', items: [group('Operations', 'core/operations')] },
  ]);
});

test('no sources give no groups', () => {
  assert.deepEqual(sidebarByProduct([]), []);
});
