import Link from "next/link";
export default function Missing() {
  return (
    <div className="center">
      Không tìm thấy trang<Link href="/storefront">Về trang giới thiệu</Link>
    </div>
  );
}
