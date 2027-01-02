import { MailLink } from "@/components/mail-link";
import { labMode } from "@/lib/auth-provider";
import { lifecycle } from "@/lib/lifecycle";
import { PrimaryButton } from "@/components/ui/primary-button";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Workflow,
  ShieldCheck,
  PanelsTopLeft,
} from "lucide-react";
import { Brand, Theme } from "@/components/brand";
import Visual from "@/components/visual";
import { sign } from "@/lib/actions";
const features = [
  [
    Workflow,
    "Điều phối công việc",
    "Giao nhiệm vụ, theo dõi từng bước và tiếp tục từ đúng điểm đã dừng.",
  ],
  [
    ShieldCheck,
    "Kiểm duyệt sản phẩm",
    "Ghi nguồn, xem lại kết quả và chủ động chọn sản phẩm trước khi lên kế hoạch.",
  ],
  [
    PanelsTopLeft,
    "Tổ chức bán hàng",
    "Lưu kế hoạch và kịch bản tư vấn cùng lịch sử của từng nhiệm vụ.",
  ],
] as const;
export default async function Store({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; notice?: string; error?: string }>;
}) {
  const lab = labMode();
  const { auth, error, notice } = await searchParams;
  const reg = auth === "register";
  return (
    <div className="site">
      <header>
        <div className="wrap row">
          <Brand />
          <nav>
            <a href="/storefront#features">Tính năng</a>
            <a href="/storefront#process">Quy trình</a>
            <a href="/storefront#plans">Bảng giá</a>
            <a href="/storefront#help">Hỗ trợ</a>
          </nav>
          <Theme />
          <Link href="?auth=login">Đăng nhập</Link>
          <Link className="primary" href="?auth=register">
            Đăng ký <ArrowUpRight />
          </Link>
        </div>
      </header>
      <main>
        {auth ? (
          <section className="panel auth">
            <Link href="/storefront">← Trang giới thiệu</Link>
            <h2>{reg ? (lab ? "Đăng ký thử nghiệm" : "Tạo văn phòng") : "Đăng nhập"}</h2>
            {error && (
              <p role="alert">
                {error === "db"
                  ? "Chưa thể kết nối cơ sở dữ liệu."
                  : error === "access"
                    ? "Bạn cần đăng nhập bằng tài khoản có quyền truy cập."
                    : "Không thể xác nhận thông tin. Hãy kiểm tra lại hoặc thử đăng nhập."}
              </p>
            )}
            {lab && <p>Supabase cục bộ · Chỉ dùng email @example.org. Tài khoản cần được liên kết riêng.</p>}
            {lab && notice && <p role="status">{notice === "ok" ? "Đã xác nhận. Hãy đăng nhập lại." : "Nếu yêu cầu hợp lệ, hãy kiểm tra Mailpit."}</p>}
            <form action={lab && reg ? lifecycle : sign} className="stack">
              <input
                type="hidden"
                name={lab && reg ? "flow" : "mode"}
                value={reg ? "register" : "login"}
              />
              {reg && !lab && (
                <label>
                  Tên văn phòng
                  <input name="name" required maxLength={90} />
                </label>
              )}
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                />
              </label>
              <label>
                Mật khẩu (10–128 ký tự)
                <input
                  type="password"
                  name="password"
                  minLength={10}
                  maxLength={128}
                  required
                  autoComplete={reg ? "new-password" : "current-password"}
                />
              </label>
              <PrimaryButton>
                {reg ? (lab ? "Đăng ký thử nghiệm" : "Tạo văn phòng") : "Đăng nhập"}
              </PrimaryButton>
              <Link href={reg ? "?auth=login" : "?auth=register"}>
                {reg ? "Đã có tài khoản? Đăng nhập" : "Đăng ký văn phòng mới"}
              </Link>
            </form>
            {lab && <details><MailLink/><summary>Xác minh email hoặc quên mật khẩu</summary>
              <form action={lifecycle} className="stack">
                <label>Email thử nghiệm<input type="email" name="email" required /></label>
                <button name="flow" value="resend">Gửi lại email xác minh</button>
                <button name="flow" value="recover">Yêu cầu đặt lại mật khẩu</button>
                <label>Mã token trong liên kết Mailpit<input type="password" name="code" autoComplete="off" /></label>
                <button name="flow" value="confirm">Xác minh email</button>
                <label>Mật khẩu mới<input type="password" name="password" minLength={10} autoComplete="new-password" /></label>
                <button name="flow" value="reset">Đặt lại mật khẩu</button>
              </form>
            </details>}
          </section>
        ) : (
          <>
            <div className="hero">
              <section className="wrap">
                <div>
                  <span className="tag">
                    <i /> Phiên bản thử nghiệm
                  </span>
                  <h1>
                    Văn phòng AI
                    <br />
                    cho <em>kinh doanh</em>
                  </h1>
                  <p>
                    Tìm nguồn hàng, chuẩn bị nội dung và tư vấn khách hàng trong
                    cùng một văn phòng. Bạn quyết định ở từng bước.
                  </p>
                  <div className="flex flex-wrap items-center gap-5">
                    <Link className="primary" href="?auth=register">
                      Tạo văn phòng <ArrowRight />
                    </Link>
                    <a href="/storefront#process">Xem quy trình</a>
                  </div>
                </div>
                <Visual />
              </section>
            </div>
            <div className="wrap sections">
              <section id="features">
                <small>TÍNH NĂNG</small>
                <h2>Một nơi để quản lý công việc</h2>
                <div className="cards">
                  {features.map(([Icon, title, text]) => (
                    <article className="panel" key={title}>
                      <i>
                        <Icon />
                      </i>
                      <h3>{title}</h3>
                      <p>{text}</p>
                    </article>
                  ))}
                </div>
              </section>
              <section id="process">
                <small>QUY TRÌNH</small>
                <h2>Bạn duyệt từng công đoạn</h2>
                <ol className="steps">
                  {[
                    "Tìm nguồn hàng",
                    "Duyệt sản phẩm",
                    "Lập kế hoạch bán",
                    "Tư vấn khách hàng",
                  ].map((x, i) => (
                    <li key={x}>
                      <small>0{i + 1}</small>
                      {x}
                    </li>
                  ))}
                </ol>
                <p>
                  Hiện bạn nhập kết quả và xác nhận thủ công. AI, dữ liệu sàn và
                  gửi tin tự động chưa kết nối.
                </p>
              </section>
              <section id="plans">
                <small>BẢNG GIÁ VÀ SO SÁNH</small>
                <h2>Gói thuê văn phòng</h2>
                <p>
                  Gói dự kiến, chưa mở thanh toán. Tài khoản thử nghiệm không
                  thu phí.
                </p>
                <div className="cards">
                  {[
                    [
                      "Trải nghiệm",
                      "Miễn phí",
                      "Quản lý nhiệm vụ và lịch sử duyệt",
                    ],
                    [
                      "Chuyên nghiệp",
                      "Chưa công bố giá",
                      "Dự kiến thêm tự động hóa và kết nối sàn",
                    ],
                    [
                      "Doanh nghiệp",
                      "Chưa công bố giá",
                      "Dự kiến thêm quản trị nhiều nhóm và tích hợp riêng",
                    ],
                  ].map(([title, price, text]) => (
                    <article className="panel" key={title}>
                      <small>{title}</small>
                      <h3>{price}</h3>
                      <p>{text}</p>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
        <section className="wrap help" id="help">
          <h2>Trung tâm hỗ trợ</h2>
          <details>
            <summary>Làm thế nào để bắt đầu?</summary>Đăng ký văn phòng, mở Giám
            đốc AI và nhập nhiệm vụ. Ghi kết quả trước khi chuyển bước.
          </details>
          <details>
            <summary>Vì sao tôi không vào được văn phòng?</summary>Kiểm tra
            email, mật khẩu và quyền văn phòng với chủ hệ thống. Phiên hết hạn
            sau 12 giờ.
          </details>
          <details>
            <summary>Dữ liệu cũ có được đồng bộ?</summary>Ứng dụng Vite vẫn lưu
            riêng trên thiết bị. Studio chưa nhập dữ liệu cũ.
          </details>
        </section>
      </main>
    </div>
  );
}
