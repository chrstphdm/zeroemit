process TREAT {
    input:
    val x

    when:
    x > 1

    shell:
    '''
    echo !{x}
    '''
}

workflow {
    TREAT(channel.of(1, 2))
}
