import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rearPanelScale, previewFrontScale} from '../src/utils/floatingPanels.ts'

test('rear panel geometry fits either measured front panel and hover expands it', () => {
    for (const [front, rear] of [
        [{width: 736, height: 88}, {width: 250, height: 60}],
        [{width: 250, height: 60}, {width: 736, height: 88}],
        [{width: 286, height: 132}, {width: 250, height: 60}],
        [{width: 250, height: 60}, {width: 286, height: 132}],
    ]) {
        const idle = rearPanelScale(rear, front, 8)
        const preview = rearPanelScale(rear, front, 4)
        assert.ok(idle > 0 && idle < preview && preview < 1)
        assert.ok(rear.width * idle <= front.width - 16 + 1e-10)
        assert.ok(rear.height * idle <= front.height - 8 + 1e-10)
        assert.ok(previewFrontScale(front, 4) < 1)
    }
})

test('unmeasured panels remain finite and untransformed', () => {
    const empty = {width: 0, height: 0}
    assert.equal(rearPanelScale(empty, empty, 8), 1)
    assert.equal(previewFrontScale(empty, 4), 1)
})
