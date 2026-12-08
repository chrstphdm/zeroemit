workflow {
    channel.fromPath('data/terrain.csv')
        .splitCsv(header: true)
        .view()
}
