import type { MockPaperBundle, MockTestMeta } from '../../shared/types';
import { MOCK_1_BUNDLE } from './mock1';
import { MOCK_2_BUNDLE } from './mock2';
import { MOCK_3_BUNDLE } from './mock3';

export const MOCK_BUNDLES: MockPaperBundle[] = [MOCK_1_BUNDLE, MOCK_2_BUNDLE, MOCK_3_BUNDLE];

export const MOCK_TEST_CATALOG: MockTestMeta[] = MOCK_BUNDLES.map((bundle) => bundle.meta);

export function getMockBundleById(mockTestId: string): MockPaperBundle | null {
  return MOCK_BUNDLES.find((b) => b.meta.mockTestId === mockTestId) ?? null;
}
