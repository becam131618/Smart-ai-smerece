import type { ComponentProps } from "react";

// Giữ hành vi submit, tên trường và giá trị mà Server Actions đang đọc.
export function PrimaryButton({
  className,
  type = "submit",
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={className ? "primary " + className : "primary"}
      {...props}
    />
  );
}
