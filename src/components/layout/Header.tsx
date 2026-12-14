import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '@tanstack/react-router'
import {
  BookOpen,
  ExternalLink,
  Gamepad2,
  History,
  Home,
  Info,
  Instagram,
  Megaphone,
  Menu,
  Plus,
  X,
} from 'lucide-react'
import { INSTAGRAM_URL } from '../../lib/og'

/**
 * サイト共通ヘッダー。デスクトップでは主要ページを常に見えるナビゲーションに置き、
 * 小さい画面ではハンバーガーメニューにまとめる。
 * メニューは背景を暗くするオーバーレイ付きの右ドロワー(モーダル風)。
 * ログイン/新規登録は当面サービスとして提供しないため導線を出さない
 * (ページ・APIは残してある。再開時はメニューに項目を戻す)。
 */
export function Header() {
  // 状態は open ブール値のみ。ドロワーは常時マウントしておき、開閉は translate/opacity の
  // トランジションで表現する(閉じているときは inert で操作・フォーカスを無効化)。
  // こうすることで連打しても状態が競合せず(rAF や onTransitionEnd による中間状態が無い)、
  // 不可視のまま開きっぱなしになる/スクロールロックが残る、といった不具合を避けられる。
  const [open, setOpen] = useState(false)
  // SSR/ハイドレーション時に createPortal を実行しないため、マウント後にのみ描画する。
  const [mounted, setMounted] = useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- createPortal を SSR/ハイドレーション中に実行しないためのマウント判定
  useEffect(() => setMounted(true), [])

  const openMenu = () => setOpen(true)
  const close = () => setOpen(false)

  // メニュー表示中は背面ページのスクロールをロックする。
  useEffect(() => {
    if (!open) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [open])

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center" onClick={close}>
          {/* 多くのページで LCP になる画像。表示は高さ 32px(幅 160px)なので、
              2x/3x 用の WebP を出し分ける(元の PNG 32KB → 5〜9KB)。 */}
          <img
            src="/header-logo-kana-320.webp"
            srcSet="/header-logo-kana-320.webp 320w, /header-logo-kana-478.webp 478w"
            sizes="160px"
            alt="シャトルマッチ"
            className="h-8 w-auto"
            width={478}
            height={96}
            fetchPriority="high"
          />
        </Link>

        {/* 主要な読み物・サービス紹介へは、JS が動かない状態でも辿れる実リンクを置く。
            初めての人が「何をするサービスか」「どう使うか」を見つけやすくするため。 */}
        <nav aria-label="主要ナビゲーション" className="hidden items-center gap-1 lg:flex">
          <Link
            to="/guide"
            className="rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
          >
            使い方ガイド
          </Link>
          <Link
            to="/about"
            className="rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
          >
            サービス紹介
          </Link>
          {/* 外部リンク。ナビが文字だらけにならないようアイコンのみにし、名前は aria-label で渡す */}
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="公式 Instagram(新しいタブで開く)"
            title="公式 Instagram"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-50 hover:text-brand-700"
          >
            <Instagram className="h-[18px] w-[18px]" aria-hidden />
          </a>
          <Link
            to="/organizer/rooms/new"
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" aria-hidden />
            乱数表をつくる
          </Link>
        </nav>

        {/* 小さい画面: Instagram はメニューを開かなくても見えるよう、ハンバーガーの横にも置く
            (lg 以上では上の主要ナビに出るので隠す)。ドロワー内の文字つきリンクも残している。 */}
        <div className="flex items-center gap-1 lg:hidden">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="公式 Instagram(新しいタブで開く)"
            title="公式 Instagram"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-brand-700"
          >
            <Instagram className="h-5 w-5" aria-hidden />
          </a>
          <button
            type="button"
            aria-label="メニュー"
            aria-expanded={open}
            onClick={openMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 active:scale-90"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* ドロワーは常時マウントし、open で開閉をトランジションする。閉じている間は
          inert + pointer-events-none で操作・フォーカス・クリックを無効化する。 */}
      {mounted
        ? createPortal(
            <div
              // 閉じている間はキーボードフォーカス・クリックを無効化する(React 19 の inert)。
              inert={!open}
              className={
                'fixed inset-0 z-50 ' + (open ? '' : 'pointer-events-none')
              }
              role="dialog"
              aria-modal="true"
              aria-hidden={!open}
              aria-label="メニュー"
            >
              <button
                type="button"
                aria-label="メニューを閉じる"
                onClick={close}
                className={
                  'absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-[250ms] ease-out ' +
                  (open ? 'opacity-100' : 'opacity-0')
                }
              />
              <div
                className={
                  'absolute right-0 top-0 flex h-full w-64 max-w-[80%] flex-col bg-white p-4 shadow-xl transition-transform duration-[250ms] ease-out will-change-transform ' +
                  (open ? 'translate-x-0' : 'translate-x-full')
                }
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">メニュー</span>
                  <button
                    type="button"
                    aria-label="閉じる"
                    onClick={close}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="space-y-1">
                  <Link
                    to="/"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Home className="h-4 w-4 text-slate-400" />
                    TOP
                  </Link>
                  <Link
                    to="/past"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <History className="h-4 w-4 text-slate-400" />
                    過去の開催
                  </Link>
                  <Link
                    to="/guide"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <BookOpen className="h-4 w-4 text-slate-400" />
                    使い方ガイド
                  </Link>
                  <Link
                    to="/game"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Gamepad2 className="h-4 w-4 text-slate-400" />
                    ミニゲーム
                  </Link>
                  <div className="my-2 border-t border-slate-100" />
                  <Link
                    to="/releases"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Megaphone className="h-4 w-4 text-slate-400" />
                    リリースノート
                  </Link>
                  <Link
                    to="/about"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Info className="h-4 w-4 text-slate-400" />
                    シャトルマッチについて
                  </Link>
                  {/* 外部サイトなので新しいタブで開く。ドロワーは閉じておく。 */}
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Instagram className="h-4 w-4 text-slate-400" />
                    公式 Instagram
                    <ExternalLink className="ml-auto h-3.5 w-3.5 text-slate-300" aria-hidden />
                  </a>
                </nav>
              </div>
            </div>,
            document.body,
          )
        : null}
    </header>
  )
}
