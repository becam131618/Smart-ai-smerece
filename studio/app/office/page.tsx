import { Space, type Props } from "@/components/space";
export default function Page(props: Props) {
  return <Space {...props} admin={false} />;
}
