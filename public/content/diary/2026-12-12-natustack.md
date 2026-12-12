# NatuStack 里的一次查询

假设我想问助手一件很小的事，电脑上的某个服务还在运行吗？

我希望它能回答这个问题。至于能不能更改设置、重启服务，那是另外的决定。把这几件事分开，是 NatuStack 的出发点。

## 先看一张回执

在 v0.2 的本地示例里，查询由一个模块负责。它只提供事先登记的操作。调用方提交请求，框架检查授权，再交给模块处理。

读示例输出时，我会先看回执里的 `outcome`。

- **success**　查询成功。示例服务返回了正常状态。
- **denied**　这次查询没有获准，服务的实际状态仍然未知。
- **unavailable**　查询已经获准，但服务暂时没有响应。

后两种情况都拿不到数据，下一步却完全不同。前者应该核对授权范围，后者才需要检查服务。这就是回执里单独保留结果的用处。

## 自己试一次

这是一个早期的开源参考实现。准备好 Linux 和 Python 3.11 或更新版本，在项目根目录运行下面的示例即可。默认使用示例数据，无需接入云端模型。

```sh
python3 -m examples.run_framework
```

[中文说明](https://github.com/Natume-party/NatuStack/blob/main/docs/README.zh-CN.md)　[模块开发指南](https://github.com/Natume-party/NatuStack/blob/main/docs/module-authoring.md)　[v0.2.0 发布记录](https://github.com/Natume-party/NatuStack/releases/tag/v0.2.0)

[返回作品](#/works)
