import { albumNavigation, contactNavigation, downloadNavigation, eventNavigation } from "../data/navigation";

/**
 * 全ページ共通のフッターです。メニューを開かなくても、作品・ダウンロード・連絡先へ移動できます。
 * JavaScriptが動かない環境でも、ここが全ページへの入口になります。
 */
export default function Cfooter() {
  return (
    <footer className="site-footer">
      <div className="site-container">
        <nav aria-label="作品とダウンロード">
          <ul>
            {[...eventNavigation, ...albumNavigation, downloadNavigation].map((item) => (
              <li key={item.href}><a href={item.href}>{item.label}</a></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="連絡先">
          <ul>
            {contactNavigation.map((item) => (
              <li key={item.href}><a href={item.href}>{item.kind}</a></li>
            ))}
          </ul>
        </nav>
        <p>Copyright © 2025 Gunma University Sakkyoku Club</p>
      </div>
    </footer>
  );
}
