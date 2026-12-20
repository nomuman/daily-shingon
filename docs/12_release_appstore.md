# iOSのアーカイブを手元で確認する

[配信用スクリプト](../scripts/archive-and-upload.sh)は、Xcodeのワークスペースからアーカイブを作り、IPAを書き出します。EASを使う場合は[ビルド条件](11_release_eas.md)を参照してください。両方から同じ番号のビルドを送らないようにします。

## 事前に用意するもの

- iOS用の開発環境、プロジェクトの依存関係、署名できるApple Developerチーム。
- `ios/` にワークスペースがない場合は、変更を退避した作業コピーで `npx expo prebuild --platform ios` を実行し、生成された構成とスキームを確認します。
- 署名用のチームIDをシェルの環境変数 `DEVELOPMENT_TEAM` に設定します。値、証明書、API秘密鍵、生成したアーカイブはリポジトリに含めません。

## ローカルへの書き出し

```sh
EXPORT_DESTINATION=export ./scripts/archive-and-upload.sh
```

既定では一時ディレクトリに新しい保存先を作ります。署名に必要なプロビジョニング設定を確認し、終了時に表示されるIPAの保存先を控えてください。

| 変数                          | 使いどころ                                     |
| ----------------------------- | ---------------------------------------------- |
| `IOS_WORKSPACE`               | `ios/` にワークスペースが複数ある場合          |
| `IOS_SCHEME`                  | スキーム名とワークスペース名が異なる場合       |
| `ARCHIVE_PATH`、`EXPORT_PATH` | 出力を保管する場合。既存のパスは指定できません |

## 提出を伴う操作

`EXPORT_DESTINATION=upload` はXcodeからアップロードします。`api-upload` は書き出したIPAをAPI経由で送ります。後者では `ASC_API_KEY_ID` と `ASC_ISSUER_ID` に加え、実行環境が秘密鍵を利用できる必要があります。

送信後は[提出時の確認表](checklists/app_store_submission_guide.md)で処理状態と対象ビルドを確認します。
