# 把 frames/ 裡的限定拍貼框圖片轉成 frames.js（嵌成 base64，下載拍貼時才不會被瀏覽器擋住）
# 換圖：把新圖放進 frames/（尺寸 1076×1522，格子位置要和原圖一樣），再執行 python3 make-frames.py
import base64, pathlib
root = pathlib.Path(__file__).resolve().parent
names = {'apr4': 'apr-4.jpg', 'apr8': 'apr-8.jpg', 'may4': 'may-4.jpg', 'may8': 'may-8.jpg', 'jun4': 'jun-4.jpg', 'jun8': 'jun-8.jpg'}
out = ['// 由 make-frames.py 產生，請勿手改', 'const FRAME_IMG={']
for k, n in names.items():
    out.append(f"'{k}':'data:image/jpeg;base64,{base64.b64encode((root/'frames'/n).read_bytes()).decode()}',")
out.append('};')
(root / 'frames.js').write_text('\n'.join(out), encoding='utf-8')
print('已更新 frames.js')
