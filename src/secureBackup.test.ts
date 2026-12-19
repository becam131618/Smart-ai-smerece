import { expect, test } from "vitest";
import { seed } from "./seed";
import { seal, unlock } from "./secureBackup";
test("Sao lưu mã hóa phục hồi dữ liệu và từ chối sai mật khẩu", async () => {
  const data = seed();
  const pass = "kiểm thử mật khẩu";
  const box = await seal(data, pass);
  expect(JSON.stringify(box)).not.toContain(data.products[0].name);
  expect(await unlock(box, pass)).toEqual(data);
  await expect(unlock(box, pass + "!")).rejects.toThrow(/Sai mật khẩu/);
  await expect(seal(data, "abc")).rejects.toThrow(/12/);
});
