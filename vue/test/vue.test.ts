import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import type { ClearSignPreview } from '@clearsign/core';
import * as core from '@clearsign/core';
import { ClearSignModal, useClearSign, withClearSign, ClearSignRejectedError } from '../src/index.js';

vi.mock('@clearsign/core', () => ({
  buildPreview: vi.fn(),
}));

const basePreview: ClearSignPreview = {
  version: 1,
  risk: 'ok',
  warnings: [],
  network: {
    passphrase: 'Test SDF Network ; September 2015',
    rpcMatches: true,
    signatureBound: true,
  },
  envelope: {
    source: 'GCFBY2QJS33QF6SD44QKHYKCDRCVKEGWNAUOCBC5CRAT6UFRNHOPK34B',
    sequence: '1',
    fee: '100',
    operations: [],
  },
  auth: [],
  simulation: { status: 'success' },
  effects: [],
  summary: ['Call transfer on contract CABC...KTYF'],
  raw: { xdr: 'AAAAAgAAAAA=' },
};

describe('@clearsign/vue ClearSignModal', () => {
  it('renders loading state when loading=true and preview=null', () => {
    const wrapper = mount(ClearSignModal, {
      props: { preview: null, loading: true },
    });

    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.attributes('aria-busy')).toBe('true');
    expect(wrapper.text()).toContain('Decoding and simulating the transaction');
    expect(wrapper.findAll('button').map((b) => b.text())).toEqual(['Reject']);
  });

  it('renders ready state and emits approve on click', async () => {
    const wrapper = mount(ClearSignModal, {
      props: { preview: basePreview },
    });

    expect(wrapper.text()).toContain('Decoded and verified');
    const approveBtn = wrapper.findAll('button').find((b) => b.text() === 'Approve');
    expect(approveBtn).toBeDefined();
    expect(approveBtn?.attributes('disabled')).toBeUndefined();

    await approveBtn?.trigger('click');
    expect(wrapper.emitted('approve')).toHaveLength(1);
  });

  it('gates review risk until checkbox is checked and resets when preview changes', async () => {
    const reviewPreview: ClearSignPreview = {
      ...basePreview,
      risk: 'review',
      warnings: [
        { code: 'UNVERIFIED_CONTRACT', severity: 'review', message: 'Unverified contract' },
      ],
    };

    const wrapper = mount(ClearSignModal, {
      props: { preview: reviewPreview },
    });

    const approveBtn = wrapper.findAll('button').find((b) => b.text() === 'Approve');
    expect(approveBtn?.attributes('disabled')).toBeDefined();

    const checkbox = wrapper.find('input[type="checkbox"]');
    await checkbox.setValue(true);
    expect(approveBtn?.attributes('disabled')).toBeUndefined();

    await wrapper.setProps({
      preview: { ...reviewPreview, raw: { xdr: 'BBBB' } },
    });
    expect(approveBtn?.attributes('disabled')).toBeDefined();
  });

  it('hides Approve button when blocked', () => {
    const blockedPreview: ClearSignPreview = {
      ...basePreview,
      risk: 'blocked',
      warnings: [{ code: 'NETWORK_MISMATCH', severity: 'blocked', message: 'Wrong network' }],
    };

    const wrapper = mount(ClearSignModal, {
      props: { preview: blockedPreview },
    });

    expect(wrapper.text()).toContain('Signing blocked');
    const approveBtn = wrapper.findAll('button').find((b) => b.text() === 'Approve');
    expect(approveBtn).toBeUndefined();
  });
});

describe('@clearsign/vue useClearSign & withClearSign', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('approves ok previews and fails closed on blocked previews', async () => {
    vi.mocked(core.buildPreview).mockResolvedValueOnce(basePreview);
    const cs = useClearSign({
      rpcUrl: 'https://soroban-testnet.stellar.org',
      networkPassphrase: 'Test SDF Network ; September 2015',
    });

    const promise = cs.requestApproval('AAAAAgAAAAA=');
    await vi.waitFor(() => expect(cs.loading.value).toBe(false));
    expect(cs.open.value).toBe(true);

    cs.onApprove();
    await expect(promise).resolves.toBe(true);
    expect(cs.open.value).toBe(false);

    vi.mocked(core.buildPreview).mockRejectedValueOnce(new Error('rpc down'));
    const blockedPromise = cs.requestApproval('AAAAAgAAAAA=');
    await vi.waitFor(() => expect(cs.loading.value).toBe(false));
    expect(cs.preview.value?.risk).toBe('blocked');
    expect(cs.preview.value?.network.rpcMatches).toBe(false);

    cs.onApprove();
    await expect(blockedPromise).resolves.toBe(false);
  });

  it('withClearSign blocks wrapped signer when approval is rejected', async () => {
    const rawSign = vi.fn().mockResolvedValue('signed-xdr');
    const safeSign = withClearSign(rawSign, {
      requestApproval: vi.fn().mockResolvedValue(false),
    });

    const sampleXdr = 'A'.repeat(64);
    await expect(safeSign(sampleXdr)).rejects.toThrow(ClearSignRejectedError);
    expect(rawSign).not.toHaveBeenCalled();
  });
});
