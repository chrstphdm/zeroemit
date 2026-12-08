workflow {
    channel.of(1, 2, 3).view { n -> "n=${n} next=${n + 1}" }
}
