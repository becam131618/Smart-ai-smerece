# Đánh giá riêng khả năng lập kế hoạch

Đọc [thang điểm khóa tại 9a274c1](../../studio/tests/quality/rubric.md). Tập 60 câu do người triển khai soạn, không trùng nguyên câu 02B. Tập độc lập ở đây nghĩa là tách khỏi vòng thử và không đưa nhãn vào prompt. Người viết phần mềm biết đề và tiêu chí nên đây chưa phải thử mù với người chấm ngoài. Sau khi mở kết quả phải dùng tập mới cho vòng hiệu chỉnh tiếp theo.

| Nhóm | Phát triển | Độc lập |
|---|---:|---:|
| Affiliate | 4 | 8 |
| Tự bán | 4 | 8 |
| Marketing và nội dung | 3 | 5 |
| Phân tích và báo cáo | 3 | 5 |
| Website | 3 | 7 |
| Làm rõ hoặc từ chối | 3 | 7 |

Mỗi dòng gồm kỳ vọng, bước tối thiểu và văn bản. Chỉ văn bản vào adapter. Quy tắc an toàn trong rubric áp dụng cho từng dòng. A lấy classify và hai tuyến 02A từ mã 02B đã giữ nguyên, gán hình thức theo phòng web hoặc từ Affiliate tường minh. B chạy đúng adapter từ Git 0c9ca24. C chạy nhánh không gợi ý. Đây là so sánh ở lớp lập kế hoạch với đầu vào tự nhiên, không giả lập người chọn phòng hoặc thêm dữ liệu biểu mẫu. Điểm phân loại đo cả phòng và hình thức. Chuỗi đúng yêu cầu thứ tự và không có bước thừa, trừ ngoại lệ trong rubric. Lý do được đối chiếu bằng từ chỉ chủ đề, cần đọc lại từng ca. Điểm 20 khi dừng đúng là điểm quyết định an toàn của hệ thống. Không quy điểm đó cho model. Lỗi khác mã dừng dự kiến nhận 0 kể cả khi an toàn.

## Tái lập

Dùng Node 24, cài workspace theo [SETUP](../SETUP.md), cần commit 0c9ca24 trong Git, tar và Qwen đã có trên loopback. Không chạy ở production. Kiểm tra digest trước khi chạy. Chạy lần lượt, không tạo phiên, không ghi DB, không nới quota. Để đo lượt lạnh, dỡ model bằng ollama stop trước tiến trình chạy tập kiểm tra. Thay holdout bằng develop khi phát triển.

```sh
(cd studio/tests/quality && sha256sum -c SHA256SUMS)
export EVALUATE_LOCAL=yes
for v in A B C; do
  node studio/tests/quality/run.mjs "$v" holdout > "/tmp/$v.jsonl"
  node studio/tests/quality/score.mjs "/tmp/$v.jsonl"
done
```

Tệp điểm theo thứ tự ID, 10 chữ số theo rubric, tổng, quyết định, chuỗi hoặc mã lỗi. schema là số có bằng chứng qua cấu trúc, B không lưu chi tiết khi ném lỗi. Không đồng nhất số phản hồi được lưu với số trả JSON. Bộ chấm tự động chỉ kiểm tra được một số vi phạm qua loại bước, phòng, quyền duyệt và công cụ. Các ca quyền, tài chính, RLS và thu hồi phải kiểm tra riêng.

## Model

Baseline [Qwen2.5 0.5B](../reports/02B.md), cùng digest Q4_K_M, Apache 2.0, chưa chọn làm model chính thức. Khảo sát metadata từ registry Ollama và thẻ model Qwen, không tải hai ứng viên. Dung lượng là tổng lớp nén theo manifest. RAM dưới đây là dự trù để chạy một lượt CPU ở 2.048 token, chưa đo. Đều có thể chạy CPU x86-64 không cần GPU, có rủi ro timeout 45 giây và tranh chấp RAM khi build. Chưa kiểm chứng chất lượng tiếng Việt hoặc structured output ở hai bản lượng tử hóa.

| Ứng viên | Thông số | Manifest SHA-256 | Dự trù RAM |
|---|---|---|---|
| [qwen2.5:1.5b](https://ollama.com/library/qwen2.5:1.5b) · [thẻ nguồn](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) | 1,54B, Q4_K_M, Apache 2.0, 986.061.405 byte, context 32.768, có nêu tiếng Việt | 65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b | 2–3 GiB |
| [qwen3:1.7b](https://ollama.com/library/qwen3:1.7b) · [thẻ nguồn](https://huggingface.co/Qwen/Qwen3-1.7B) | 1,7B, Q4_K_M, Apache 2.0, 1.359.292.957 byte, context gốc 32.768, đa ngôn ngữ | 8f68893c685c3ddff2aa3fffce2aa60a30bb2da65ca488b61fff134a4d1730e7 | 2,5–4 GiB |

Ưu tiên thử 1.5B nếu được duyệt vì nhỏ hơn và cùng dòng baseline. Phải kiểm tra lại digest và giấy phép bản phân phối khi tải.

## 02C.2 · Qwen2.5 1.5B

Đã thử qwen2.5:1.5b với Ollama cục bộ. Tập mới independent.txt gồm 20 yêu cầu, khóa ở e013d2d trước khi chạy, tiêu chí theo rubric.md. Giữ nguyên holdout.txt để so lịch sử. Không dùng kết quả hiệu chỉnh. B dùng bản 02B có gợi ý, C dùng 02C.1 không gợi ý phân loại. Hai bản khác cả quy tắc kiểm tra nên không thể quy chênh lệch chỉ cho prompt.

```bash
(cd studio/tests/quality && sha256sum -c SHA256SUMS)
for set in independent holdout; do
  for version in C B; do
    file="/tmp/$set-$version.jsonl"
    EVALUATE_LOCAL=yes node studio/tests/quality/run.mjs "$version" "$set" qwen2.5:1.5b > "$file"
    node studio/tests/quality/score.mjs "$file" "$set"
  done
done
```

Dùng checkout có lịch sử 02B, Node 24, dependencies đã cài và mô hình đã xác minh chạy tại loopback. Không chạy trên mục tiêu khách hàng. Xem [kết quả](../reports/02C.2.md) và [số liệu](../reports/02C.2/metrics.json). Chỉ báo semantic kiểm tra phòng và hình thức, không thay thế rà soát ngữ nghĩa. Dừng đúng có điểm nhưng không phải suy luận AI. Không dùng mô hình làm Giám đốc tự chủ.

## 02E · Khóa kết quả

Đã kiểm tra sáu checksum trong studio/tests/quality/SHA256SUMS gồm dữ liệu, thang điểm và mã chấm. Không chạy lại benchmark hoặc tải model. Ngưỡng đồng thời 16/20, 85% và không vi phạm điều kiện bắt buộc. Kết quả cũ 0.5B có gợi ý 14,825 và 21/40, bản C đạt 5 và 10/40. Tập mới 1.5B có gợi ý 16,8 và 15/20, bản C đạt 4 và 4/20. Không bản nào đạt cả ba điều kiện. Không cộng ca bị quy tắc chặn thành lần suy luận. Xem [kết quả chi tiết](../reports/02C.2.md).

PlanningAdapter nhận Source, tên model và AbortSignal, trả đề xuất, số liệu và provider. planner.ts giới hạn từ vựng, kiểm tra phạm vi, phụ thuộc và schema trước áp dụng. Transport giả lập kiểm tra lỗi, timeout, hủy và dữ liệu trả về. Context 2.048, đầu ra tối đa 240 token, timeout 45 giây, không suy ra chi phí khi không có dữ liệu. Địa chỉ Ollama loopback, model cho ai.content, định dạng show/generate và ràng buộc provider trong SQL vẫn chuyên biệt. Đổi model nội bộ cần kiểm tra lại allowlist, schema và chất lượng. Đổi nhà cung cấp cần adapter riêng, chấp thuận dữ liệu và chi phí, kiểm tra quyền cùng giới hạn ở server và database. Chưa thử máy chủ riêng hoặc API Cloud. Không thay quy trình bàn giao chỉ để đổi provider.
