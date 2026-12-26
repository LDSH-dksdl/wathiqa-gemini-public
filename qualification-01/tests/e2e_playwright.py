"""اختبارات واجهة شاملة عبر Playwright (حاسوب + هاتف) مع التقاط صور الأدلة."""

import functools
import http.server
import pathlib
import socketserver
import threading

from playwright.sync_api import sync_playwright

APP_DIR = pathlib.Path(__file__).resolve().parent.parent
EVIDENCE_DIR = APP_DIR / "evidence"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(APP_DIR))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, f"http://127.0.0.1:{port}/"


def assert_no_horizontal_overflow(page, label):
    metrics = page.evaluate(
        "() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth })"
    )
    assert metrics["scrollWidth"] <= metrics["clientWidth"] + 1, (
        f"{label}: horizontal overflow detected ({metrics})"
    )


def run_desktop_tests(browser, base_url):
    console_errors = []
    page_errors = []

    context = browser.new_context(viewport={"width": 1280, "height": 860})
    page = context.new_page()
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: page_errors.append(str(err)))

    page.goto(base_url, wait_until="networkidle")

    # 1. التحقق الأساسي من البنية واتجاه RTL
    assert page.locator("html").get_attribute("dir") == "rtl"
    assert page.locator("html").get_attribute("lang") == "ar"
    assert page.locator(".doc-section").count() == 2
    assert page.locator(".source-card").count() == 6
    assert page.locator(".cat-btn").count() == 4  # الكل + 3 فئات
    assert_no_horizontal_overflow(page, "desktop-initial")
    page.screenshot(path=str(EVIDENCE_DIR / "01-desktop-full-overview.png"), full_page=True)

    # 2. فتح الإحالة المكررة الثانية للمصدر [1] داخل p-1-3 والتأكد من الإبراز وحفظ موضع القراءة والعودة الدقيقة
    page.locator("#cit-1-3-a").scroll_into_view_if_needed()
    scroll_before = page.evaluate("() => window.scrollY")
    page.click("#cit-1-3-a")
    scroll_after = page.evaluate("() => window.scrollY")
    assert abs(scroll_after - scroll_before) <= 2, f"reading column jumped from {scroll_before} to {scroll_after}"
    card_1 = page.locator("#card-src-1")
    assert "is-highlighted" in (card_1.get_attribute("class") or "")
    assert card_1.get_attribute("aria-current") == "true"
    assert "المصدر المفتوح" in card_1.inner_text()
    assert page.locator("#mode-btn-full").get_attribute("aria-pressed") == "true"
    page.screenshot(path=str(EVIDENCE_DIR / "02-desktop-citation-highlighted.png"))

    page.click("#return-btn-src-1")
    focused_id = page.evaluate("() => document.activeElement?.id")
    assert focused_id == "cit-1-3-a", f"expected return focus to cit-1-3-a, got {focused_id}"
    assert "is-return-highlight" in (page.locator("#p-1-3").get_attribute("class") or "")

    # 3. وضع القسم الواحد (القسم 02) + تصفية تخفي المصدر [5] + فتح [5]
    page.click("#mode-btn-sec-2")
    assert page.locator(".doc-section").count() == 1
    assert page.locator("#section-sec-2").is_visible()
    page.click("#cat-btn-hydro")
    assert page.locator(".source-card").count() == 2

    page.click("#cit-2-1-a")
    # يجب الحفاظ على وضع القسم 02 وتوسيع الفئة تلقائيًا لإظهار البطاقة [5]
    assert page.locator(".doc-section").count() == 1
    assert page.locator("#mode-btn-sec-2").get_attribute("aria-pressed") == "true"
    assert page.locator(".source-card").count() == 6
    assert "is-highlighted" in (page.locator("#card-src-5").get_attribute("class") or "")
    assert page.locator("#status-banner").is_visible()

    # 4. اختبار الحالة الاستثنائية: المرجع المفقود [99] داخل القسم الثاني
    page.click("#cit-edge-missing")
    assert page.locator("#status-banner").get_attribute("data-kind") == "warning"
    assert "99" in page.locator("#status-text").inner_text()
    # بقاء القسم الثاني وبطاقة src-5 سليمين
    assert page.locator("#mode-btn-sec-2").get_attribute("aria-pressed") == "true"
    assert "is-highlighted" in (page.locator("#card-src-5").get_attribute("class") or "")
    page.wait_for_timeout(300)
    page.screenshot(path=str(EVIDENCE_DIR / "03-desktop-section2-mode-edge-case.png"))

    # 5. التبديل يدويًا للقسم 01 ثم الضغط على العودة من بطاقة src-5 (القادمة من القسم 02)
    page.click("#mode-btn-sec-1")
    assert page.locator("#section-sec-1").is_visible()
    page.click("#return-btn-src-5")
    # يُعاد فتح القسم 02 (ويبقى في نمط القسم المفرد!) مع إبراز p-2-1 والتركيز على cit-2-1-a
    assert page.locator(".doc-section").count() == 1
    assert page.locator("#section-sec-2").is_visible()
    assert page.evaluate("() => document.activeElement?.id") == "cit-2-1-a"
    assert "is-return-highlight" in (page.locator("#p-2-1").get_attribute("class") or "")
    page.wait_for_timeout(350)
    page.screenshot(path=str(EVIDENCE_DIR / "04-desktop-return-paragraph.png"))

    # 6. التحقق من الحقول الاختيارية الغائبة في src-6 (لا يظهر undefined أو null)
    page.click("#card-src-6")
    card_6_text = page.locator("#card-src-6").inner_text()
    assert "رابط غير مرفق" in card_6_text
    assert "لا توجد ملاحظة إضافية مرفقة." in card_6_text
    assert "undefined" not in card_6_text
    assert "null" not in card_6_text

    # 7. اختبار البحث الخالي وإعادة الضبط
    page.fill("#source-search", "كلمة-غير-موجودة-اطلاقا")
    assert page.locator(".empty-state").is_visible()
    page.click("#clear-filters-btn")
    assert page.locator(".source-card").count() == 6
    assert page.locator("#mode-btn-sec-2").get_attribute("aria-pressed") == "true"

    # 8. اختبار رابط تجزئة تالف ومصدر غير موجود في العنوان (hashchange + تحميل أولي)
    page.goto(f"{base_url}#%E0%A4%A", wait_until="networkidle")
    assert page.locator("#status-banner").get_attribute("data-kind") == "warning"
    page.reload(wait_until="networkidle")
    assert page.locator("#status-banner").get_attribute("data-kind") == "warning"

    page.goto(f"{base_url}#source=does-not-exist", wait_until="networkidle")
    assert page.locator("#status-banner").get_attribute("data-kind") == "warning"
    page.reload(wait_until="networkidle")
    assert page.locator("#status-banner").get_attribute("data-kind") == "warning"
    assert page.locator(".source-card").count() == 6

    assert not console_errors, f"Console errors on desktop: {console_errors}"
    assert not page_errors, f"Page errors on desktop: {page_errors}"
    context.close()
    print("desktop.chromium: OK")


def run_mobile_tests(browser, base_url):
    console_errors = []
    page_errors = []

    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: page_errors.append(str(err)))

    page.goto(base_url, wait_until="networkidle")
    assert_no_horizontal_overflow(page, "mobile-initial")
    assert page.locator("#source-drawer").get_attribute("data-open") == "false"
    page.screenshot(path=str(EVIDENCE_DIR / "05-mobile-reader.png"))

    # فتح المصدر [2] من داخل النص على الهاتف -> يفتح الدرج السفلي ويبرز البطاقة
    page.click("#cit-1-1-b")
    page.wait_for_timeout(320)
    assert page.locator("#source-drawer").get_attribute("data-open") == "true"
    assert "is-highlighted" in (page.locator("#card-src-2").get_attribute("class") or "")
    assert_no_horizontal_overflow(page, "mobile-drawer-open")
    page.screenshot(path=str(EVIDENCE_DIR / "06-mobile-source-drawer.png"))

    # العودة إلى الفقرة الأصلية تغلق الدرج وتعيد التركيز إلى cit-1-1-b
    page.click("#return-btn-src-2")
    page.wait_for_timeout(280)
    assert page.locator("#source-drawer").get_attribute("data-open") == "false"
    assert page.evaluate("() => document.activeElement?.id") == "cit-1-1-b"
    assert "is-return-highlight" in (page.locator("#p-1-1").get_attribute("class") or "")

    # فتح الدرج ثم إغلاقه بزر Escape
    page.click("#mobile-library-toggle")
    assert page.locator("#source-drawer").get_attribute("data-open") == "true"
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)
    assert page.locator("#source-drawer").get_attribute("data-open") == "false"

    assert not console_errors, f"Console errors on mobile: {console_errors}"
    assert not page_errors, f"Page errors on mobile: {page_errors}"
    context.close()
    print("mobile.chromium: OK")


def run_cross_engine_smoke(playwright, base_url):
    for engine_name in ("firefox", "webkit"):
        browser = getattr(playwright, engine_name).launch(headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(base_url, wait_until="networkidle")
        page.click("#mode-btn-sec-1")
        page.click("#cit-1-2-a")
        assert page.locator("#section-sec-1").is_visible()
        assert page.locator(".doc-section").count() == 1
        assert "is-highlighted" in (page.locator("#card-src-4").get_attribute("class") or "")
        page.click("#return-btn-src-4")
        assert "is-return-highlight" in (page.locator("#p-1-2").get_attribute("class") or "")
        assert not errors, f"{engine_name} page errors: {errors}"
        browser.close()
        print(f"smoke.{engine_name}: OK")


def main():
    EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
    httpd, base_url = start_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            run_desktop_tests(browser, base_url)
            run_mobile_tests(browser, base_url)
            browser.close()
            run_cross_engine_smoke(p, base_url)
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
