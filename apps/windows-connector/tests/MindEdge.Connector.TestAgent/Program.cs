var seconds = args.Length > 0 && int.TryParse(args[^1], out var parsed) ? Math.Clamp(parsed, 1, 300) : 30;
await Task.Delay(TimeSpan.FromSeconds(seconds));
