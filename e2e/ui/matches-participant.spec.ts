import { expect, test } from '@playwright/test'
import {
  expectAxeWithinKnown,
  expectNoConsoleErrors,
  expectNoHorizontalOverflow,
  openMatches,
  prepare,
} from './helpers'

/**
 * 試合表(参加者視点・スマホ幅)の UI 回帰。
 * 「良くしたら、テストで固定する」ための土台。直した UX が後の変更で戻らないようにする。
 *
 * - データはモック API の固定値(10人2コート、1セット目開始済み、この端末は番号未選択)。
 * - アクセシビリティ違反は「今ある違反(axe-known-violations.json)」を許容し、増えたら落とす。
 *   直して消えたらリストからも消す(消し忘れもテストが落として知らせる)。こうしてリストを減らしていく。
 */
test.beforeEach(async ({ page }) => {
  await prepare(page)
})

test('コンソールエラーが出ない(hydration mismatch を含む)', async ({ page }) => {
  await expectNoConsoleErrors(page, await openMatches(page))
})

test('スマホ幅で横スクロールが出ない', async ({ page }) => {
  await openMatches(page)
  await expectNoHorizontalOverflow(page)
})

test('アクセシビリティ違反が既知のものから増えていない', async ({ page }) => {
  await openMatches(page)
  await expectAxeWithinKnown(page, 'matchesParticipant')
})

test('見た目が基準画像と一致する', async ({ page }) => {
  await openMatches(page)
  await expect(page).toHaveScreenshot('matches-participant.png', { fullPage: true })
})

test('参加者の端末で開くと、開いた記録を1回だけ送る(再読み込みでは送らない)', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/participant-opens')) sent.push(r.method())
  })
  await openMatches(page)
  await expect.poll(() => sent).toEqual(['POST'])
  await page.reload()
  await expect(page.locator('main [inert]')).toHaveCount(0)
  await page.waitForTimeout(1000)
  expect(sent).toEqual(['POST'])
})

/**
 * 試合表の QR を開いた状態(上部の「QRを表示」)。QrModal は運営者用リンクの QR と共用なので、
 * 部品としてはここで固定する。QR の中身は URL(ローカルの origin と共有コード)で決まるので揺れない。
 */
test.describe('QR モーダルを開いた状態', () => {
  test.beforeEach(async ({ page }) => {
    await openMatches(page)
    await page.getByRole('button', { name: 'QRを表示' }).click()
    const dialog = page.getByRole('dialog', { name: '試合表のQRコード' })
    await expect(dialog).toBeVisible()
    // 出てくるアニメーション(フェード・ポップ)の途中で測ると、半透明の文字をコントラスト不足と数えてしまう
    await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)))
  })

  test('スマホ幅で横スクロールが出ない', async ({ page }) => {
    await expectNoHorizontalOverflow(page)
  })

  test('アクセシビリティ違反が既知のものから増えていない', async ({ page }) => {
    await expectAxeWithinKnown(page, 'qrModal')
  })

  test('見た目が基準画像と一致する', async ({ page }) => {
    // 覆いは position: fixed で画面に貼りつくので、ビューポート分を撮る
    await expect(page).toHaveScreenshot('qr-modal.png')
  })
})
