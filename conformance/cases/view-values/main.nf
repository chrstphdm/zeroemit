workflow {
    channel.of('a', 1, -7, true, false, null, [1, 'x'], [k: 'v', n: 2], [[a: 1], [2, 3]], [], [:]).view()
}
